// 1.49.2, review of the time series tools (stage1 and second reading, ts-tools); R values: experiments/fix1492/C4/r*.out
import { describe, expect, it } from "vitest";
import * as ts from "../src/entries/timeseries.js";
import * as tests from "../src/entries/tests.js";

const r = { ...tests, ...ts };

const y = Array.from({ length: 40 }, (_, i) => 10 + i * 0.5 + 3 * Math.sin((i * Math.PI) / 2) + ((i * 7919) % 13) / 10);
const close = (a: readonly number[], b: readonly number[], tol: number): void => {
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => expect(Math.abs(v - b[i]!)).toBeLessThan(tol * Math.max(1, Math.abs(b[i]!))));
};

describe("arima0 with differencing forecasts the series, as R's predict", () => {
  const cases: [[number, number, number], [number, number, number], number[], number[]][] = [
    [[1, 1, 0], [0, 0, 0], [26.41399545, 26.41194079, 26.4118917, 26.41189053], [3.058934495, 4.377965864, 5.383960354, 6.229585418]],
    [[0, 1, 1], [0, 0, 0], [25.35480058, 25.35480058, 25.35480058, 25.35480058], [2.344463755, 5.190767182, 6.956408382, 8.356983381]],
    [[1, 0, 0], [0, 1, 0], [30.11563755, 33.73601979, 31.36087986, 27.68996592], [0.7188237064, 0.9883969357, 1.1776408881, 1.3236072867]],
    [[0, 2, 1], [0, 0, 0], [26.92273477, 27.34546954, 27.76820431, 28.19093908], [3.109248974, 4.45196089, 5.518850072, 6.448318122]],
  ];
  for (const [order, seasonal, mean, se] of cases) {
    it(`order ${order} seasonal ${seasonal}`, () => {
      const fit = r.arima0(y, { order, seasonal, frequency: 4 });
      const p = r.predictArima(fit, 4);
      close(p.pred, mean, 1e-4); close(p.se, se, 1e-3);
      close(r.forecast(fit, { h: 4 }).mean, mean, 1e-4);
    });
  }
  it("a series of 1e200 too", () => {
    const fit = r.arima0(y.map((v) => v * 2 ** 600), { order: [1, 1, 0] });
    close(r.predictArima(fit, 2).pred.map((v) => v / 2 ** 600), [26.41399545, 26.41194079], 1e-4);
  });
});

describe("rwf with a lag above 1 and drift (R's rwf(lag = 4, drift = TRUE))", () => {
  it("adds the drift once per cycle, with its standard error", () => {
    const a = r.rwf(y, { lag: 4, drift: true, h: 10, level: [80] });
    close(a.mean.slice(0, 6), [30.7416666667, 34.4416666667, 32.1416666667, 28.5416666667, 32.7833333333, 36.4833333333], 1e-9);
    close(a.upper.slice(0, 5).map((u) => u[0]!), [31.5861654997, 35.2861654997, 32.9861654997, 29.3861654997, 33.9936666491], 1e-9);
    expect(a.method).toBe("Random walk with drift");
    const b = r.rwf(y.slice(0, 39), { lag: 4, drift: true, h: 2, level: [80] });
    close(b.mean, [27.0571428571, 30.7571428571], 1e-9);
    close(b.upper.map((u) => u[0]!), [27.9055099466, 31.6055099466], 1e-9);
  });
  it("a fractional lag is an error, not undefined forecasts", () => {
    expect(() => r.snaive(y, { frequency: 2.5 })).toThrow(/whole number/);
    expect(() => r.rwf(y, { lag: 1.5 })).toThrow(/whole number/);
  });
});

describe("cvLm", () => {
  const x = Array.from({ length: 12 }, (_, i) => [i + 1, (i * 37) % 11]);
  const yy = x.map((v, i) => 2 + v[0]! + 0.5 * v[1]! + ((i * 7919) % 13) / 10);
  const base = r.cvLm(x, yy);
  const same = (o: typeof base): void => close([o.CV, o.AIC, o.AICc, o.BIC, o.AdjR2], [base.CV, base.AIC, base.AICc, base.BIC, base.AdjR2], 1e-7);
  it("is leave-one-out", () => expect(base.CV).toBeCloseTo(0.178822, 6));
  it("leaves out redundant and constant columns", () => {
    same(r.cvLm(x.map((v) => [...v, 2 * v[0]! + v[1]!]), yy));
    same(r.cvLm(x.map((v) => [...v, v[0]!]), yy));
    same(r.cvLm(x.map((v) => [...v, 0.1]), yy));
  });
  it("does not depend on the origin or unit of a column", () => {
    same(r.cvLm(x.map((v) => [v[0]! + 1e8, v[1]!]), yy));
    same(r.cvLm(x.map((v) => [v[0]! * 1e200, v[1]!]), yy));
  });
  it("needs one response per row", () => expect(() => r.cvLm(x, yy.slice(0, 8))).toThrow(/one value per row/));
});

describe("forecast levels (forecast's rule)", () => {
  const short = y.slice(0, 24);
  const fns: [string, (level: number[]) => { level: number[]; lower: number[][] }][] = [
    ["meanf", (level) => r.meanf(y, { h: 2, level })],
    ["naive", (level) => r.naive(y, { h: 2, level })],
    ["rwf", (level) => r.rwf(y, { h: 2, level, drift: true })],
    ["snaive", (level) => r.snaive(y, { h: 2, level, frequency: 4 })],
    ["ses", (level) => r.ses(y, { h: 2, level })],
    ["holt", (level) => r.holt(y, { h: 2, level })],
    ["hw", (level) => r.hw(y, { h: 2, level, frequency: 4 })],
    ["thetaf", (level) => r.thetaf(y, { h: 2, level, frequency: 4 })],
    ["stlf", (level) => r.stlf(y, { h: 2, level, frequency: 4 })],
    ["forecast", (level) => r.forecast(y, { h: 2, level })],
    ["forecast(ar)", (level) => r.forecast(r.ar(short), { h: 2, level })],
    ["forecastEts", (level) => r.forecastEts(r.ets(short, { model: "ANN" }), { h: 2, level })],
    ["forecastFromArima", (level) => r.forecastFromArima(r.arima(y, { order: [1, 0, 0] }), { h: 2, level })],
    ["forecastArima", (level) => r.forecastFromArima(r.forecastArima(y, { order: [1, 0, 0] }), { h: 2, level })],
    ["forecastStlm", (level) => r.forecastStlm(r.stlm(y, { frequency: 4 }), { h: 2, level })],
    ["tslm", (level) => r.tslm(y, { frequency: 4 }).forecast(2, level)],
  ];
  for (const [name, f] of fns) {
    it(name, () => {
      const a = f([0.95]); const b = f([95]);
      expect(a.level).toEqual([95]); close(a.lower[0]!, b.lower[0]!, 1e-12);
      for (const bad of [100, 150, -5]) expect(() => f([bad])).toThrow(/Confidence limit out of range/);
    });
  }
  it("predictHoltWinters takes a fraction and refuses another number", () => {
    const fit = r.holtWinters(y, { frequency: 4 });
    expect(() => r.predictHoltWinters(fit, { nAhead: 2, predictionInterval: true, level: 95 })).toThrow(/between 0 and 1/);
  });
});

describe("unknown option strings are errors", () => {
  const s = [0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1];
  it("runsTest, adfTest, tsFilter, boxTest, holtWinters", () => {
    expect(() => r.runsTest(s, { alternative: "two-sided" as never })).toThrow(/should be one of/);
    expect(() => r.adfTest(y, { alternative: "explosiv!" as never })).toThrow(/should be one of/);
    expect(() => r.tsFilter(y, [0.5], { method: "conv!" as never })).toThrow(/should be one of/);
    expect(() => r.boxTest(y, { type: "Box-pierce" as never })).toThrow(/should be one of/);
    expect(() => r.holtWinters(y, { frequency: 4, seasonal: "Additive" as never })).toThrow(/should be one of/);
    expect(r.holtWinters(y, { frequency: 4, seasonal: "add" as never }).seasonal).toBe("additive");
  });
  it("ar takes R's other name of yule-walker", () => {
    expect(r.ar(y, { method: "yw" as never }).ar).toEqual(r.ar(y).ar);
    expect(() => r.ar(y, { method: "ML!" as never })).toThrow(/should be one of/);
  });
});

describe("shapes and sizes", () => {
  it("adfTest needs more rows than coefficients", () => expect(() => r.adfTest([3, 1, 4, 1, 5, 9, 2, 6, 5, 3], { k: 3 })).toThrow(/too short/));
  it("whiteTest has q - 1 components", () => expect(() => r.whiteTest(y, { q: 3, qstar: 3, seed: 1 })).toThrow(/qstar/));
  it("accuracy", () => {
    expect(() => r.accuracy({ y, fitted: [1, 2, 3] })).toThrow(/same length/);
    expect(() => r.accuracy({ y, fitted: y }, { test: { y: [1, 2, 3], forecast: [1] } })).toThrow(/same length/);
  });
  it("supsmu", () => {
    expect(() => r.supsmu([1, 2, 3, 4, 5, 6], [1, 3, 2, 5, 4, 6, 100, 200])).toThrow(/same length/);
    const x = Array.from({ length: 20 }, (_, i) => i + 1); const v = x.map((i) => 100 + (i % 3));
    expect(() => r.supsmu(x, v, { wt: x.map(() => 0) })).toThrow(/positive/);
    const fit = r.supsmu(x, v, { span: 0.2, wt: x.map((i) => (i <= 8 ? 0 : 1)) }).y;
    expect(fit.slice(0, 5).every(Number.isNaN)).toBe(true);
    expect(fit.slice(9).every((u) => u > 99 && u < 103)).toBe(true);
  });
  it("tsFilter init has one value per coefficient", () => {
    for (const init of [[10], [1, 2, 3]]) expect(() => r.tsFilter([1, 2, 3, 4], [0.5, 0.1], { method: "recursive", init })).toThrow(/length of 'init'/);
  });
  it("tslm: a season never observed has no forecast", () => {
    const fit = r.tslm([1, 2, NaN, 4, 5, 6, NaN, 8], { frequency: 4 });
    expect(() => fit.forecast(4)).toThrow(/season 3/);
    expect(fit.forecast(2).mean.length).toBe(2);
  });
  it("fourier truncates n", () => expect(r.fourier({ frequency: 12, K: 1, n: 24.5, h: 2 })).toEqual(r.fourier({ frequency: 12, K: 1, n: 24, h: 2 })));
  it("predictAr of no horizon has no standard error", () => expect(r.predictAr(r.ar(y), 0)).toEqual({ pred: [], se: [] }));
  it("a fractional frequency is named", () => {
    const w = Array.from({ length: 160 }, (_, i) => Math.sin(i / 8) + (i % 5) / 10);
    expect(() => r.stl(w, { frequency: 52.18, sWindow: "periodic" })).toThrow(/whole number/);
    expect(() => r.mstl(w, { frequency: 52.18 })).toThrow(/whole number/);
    expect(() => r.decompose(w, { frequency: 52.18 })).toThrow(/whole number/);
    expect(() => r.hw(w, { frequency: 4.5 })).toThrow(/whole number/);
  });
  it("hw with simple starts and a missing value in the first period", () => {
    const a = y.slice(); a[2] = NaN;
    expect(r.hw(a, { frequency: 4, initial: "simple", h: 2 }).mean.every(Number.isFinite)).toBe(true);
  });
});

describe("calendars", () => {
  it("a period of 0 or below is a period of the year before", () => {
    expect(r.monthdays({ startYear: 2024, startPeriod: -9, n: 2 })).toEqual([31, 30]);
    expect(r.bizdays({ startYear: 2024, startPeriod: 0, n: 1 })).toEqual(r.bizdays({ startYear: 2023, startPeriod: 12, n: 1 }));
    expect(r.easter({ startYear: 2025, startPeriod: -8, n: 1 })).toEqual(r.easter({ startYear: 2024, startPeriod: 4, n: 1 }));
  });
  it("monthly or quarterly only", () => {
    for (const f of [r.monthdays, r.bizdays, r.easter]) expect(() => f({ frequency: 1 as never, startYear: 2024, n: 3 })).toThrow(/12 \(monthly\) or 4/);
  });
  it("the exchange's days of mourning of 2018-12-05 and 2025-01-09", () => {
    const year = (Y: number): number => r.bizdays({ startYear: Y, n: 12 }).reduce((a, b) => a + b, 0);
    expect(year(2018)).toBe(251);
    expect(year(2025)).toBe(250);
  });
});

describe("extreme values", () => {
  const m = Array.from({ length: 96 }, (_, i) => 100 * Math.sin((2 * Math.PI * i) / 12) + ((i * 7919) % 13));
  it("findfrequency of a huge series", () => {
    expect(r.findfrequency(m)).toBe(12);
    expect(r.findfrequency(m.map((v) => v * 1e160))).toBe(12);
    expect(r.findfrequency(m.map((v) => v * 1e300))).toBe(12);
  });
  const z = Array.from({ length: 40 }, (_, i) => (i * 7919) % 23);
  it("specPgram and cpgram of values with a large common part", () => {
    close(r.specPgram(z.map((v) => v + 1e15)).spec[0]!, r.specPgram(z).spec[0]!, 1e-10);
    close(r.cpgram(z.map((v) => v + 1e15)).cum, r.cpgram(z).cum, 1e-10);
  });
  it("specPgram of values near the end of the range", () => {
    const s = r.specPgram(z.map((v) => v * 4e305)).spec[0]!;
    expect(s.some(Number.isNaN)).toBe(false);
  });
});
