// Regression tests of the fixes of 1.35.1 P2f (time series on random inputs; briefs/check-1.35.1/p2f-done.ja.md,
// experiments/check1351-p2f-log.md). R's values are in the probes named at each test.
import { describe, expect, it } from "vitest";
import {
  acf, ar, boxTest, ccf, cpgram, decompose, diffinv, dmTest, fft, kpssTest, mstl, mvfft, naInterp, ndiffs, nsdiffs, ocsbTest, pacf,
  runsTest, rwf, specAr, specPgram, spectrum, stl, terasvirtaTest, tsoutliers,
} from "../src/entries/timeseries.js";
import { setWarningHandler } from "../src/index.js";

const close = (a: readonly number[], b: readonly number[], tol = 1e-12): void => {
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => (Number.isNaN(b[i]!) ? expect(v).toBeNaN() : expect(v).toBeCloseTo(b[i]!, -Math.log10(tol))));
};

describe("acf, pacf and ccf: R's lag.max and lags without a pair (experiments/check1351-p2f-acf-probe2.txt)", () => {
  const x = [1.2, 3.4, 2.2, 5.1, 4.4, 3.3];
  it("truncates lag.max toward zero after limiting it to n - 1, then checks it", () => {
    expect(acf(x, { lagMax: -0.5 }).acf).toEqual([1]);
    expect(acf(x, { lagMax: 0.5 }).acf).toEqual([1]);
    expect(acf([3], { lagMax: 3 }).acf).toEqual([1]);
    expect(() => pacf(x, { lagMax: 0.5 })).toThrow("'lag.max' must be at least 1");
    expect(() => pacf([3])).toThrow("'lag.max' must be at least 1");
    expect(() => acf([3], { type: "partial" })).toThrow("'lag.max' must be at least 1");
    close(acf([3, 1], { type: "partial" }).acf, [-0.5]);
  });
  it("gives NaN at a lag without a complete pair (na.pass)", () => {
    const w = [1, NaN, 3, NaN, 5];
    close(acf(w, { naAction: "pass" }).acf, [1, NaN, 0, NaN, -0.3]);
    close(acf(w, { type: "covariance", naAction: "pass" }).acf, [2.66666666666667, NaN, 0, NaN, -0.8], 1e-13);
    close(pacf(w, { naAction: "pass" }).acf, [NaN, NaN, NaN, NaN]);
    close(ccf(w, [1, 2, 3, 4, 5], { naAction: "pass" }).acf, [-0.216506350946110, 0, 0.288675134594813, 1, 0.288675134594813, 0, -0.216506350946110], 1e-14);
  });
  it("limits the correlations to [-1, 1] with na.pass, as R (experiments/check1351-p2f-acf-probe4.txt)", () => {
    const w = [1, NaN, 3, NaN, 5];
    close(ccf(w, [-1, -2, -3, -4, -5], { naAction: "pass" }).acf, [0.216506350946110, 0, -0.288675134594813, -1, -0.288675134594813, 0, 0.216506350946110], 1e-14);
    close(ccf(w, [1, 2, 3, 4, 5], { naAction: "pass", type: "covariance" }).acf, [-0.5, 0, 0.666666666666667, 2.666666666666667, 0.666666666666667, 0, -0.5], 1e-14);
  });
  it("ccf's default lag.max of one observation is an error, as R", () => {
    expect(() => ccf([1], [2])).toThrow("'lag.max' must be at least 0");
    expect(() => ccf(x.slice(0, 3), x.slice(0, 3), { lagMax: -1 })).toThrow("'lag.max' must be at least 0");
    expect(ccf([1, 2], [2, 1]).acf).toEqual([-1]);
  });
});

describe("boxTest: R's lag and the series without autocorrelations (experiments/check1351-p2f-acf-probe2.txt)", () => {
  const x = [1.2, 3.4, 2.2, 5.1, 4.4, 3.3];
  const three = (t: ReturnType<typeof boxTest>): number[] => [t.statistic, t.parameter, t.pValue];
  it("truncates the lag", () => {
    close(three(boxTest(x)), [0.00392912450398667, 1, 0.95001915067573195], 1e-14);
    close(three(boxTest(x, { lag: 2.5, type: "Ljung-Box" })), [0.206486384208283, 2, 0.901907609999447], 1e-14);
    close(three(boxTest(x, { lag: 5.5 })), [1.225322778191198, 5, 0.942425040835681], 1e-14);
    close(three(boxTest(x, { lag: 5, type: "Ljung-Box" })), [3.628973409644081, 5, 0.603968380774758], 1e-14);
  });
  it("gives NaN for lag 0 and for a lag of n or more, an error for a negative lag", () => {
    close(three(boxTest(x, { lag: 0 })), [NaN, 0, NaN]);
    close(three(boxTest(x, { lag: 0.5, fitdf: 0.5 })), [NaN, -0.5, NaN]);
    close(three(boxTest(x, { lag: 6 })), [NaN, 6, NaN]);
    close(three(boxTest(x, { lag: 7, type: "Ljung-Box" })), [NaN, 7, NaN]);
    close(three(boxTest([3])), [NaN, 1, NaN]);
    close(three(boxTest([NaN, 3])), [NaN, 1, NaN]);
    close(three(boxTest([1, NaN, 3, NaN, 5])), [NaN, 1, NaN]);
    expect(() => boxTest(x, { lag: -1 })).toThrow("'lag.max' must be at least 0");
  });
  it("gives NaN for a constant series (experiments/fuzz1351-timeseries-acf.json, case 290)", () => {
    close(three(boxTest(new Array(30).fill(-4.039), { lag: 3, type: "Ljung-Box" })), [NaN, 3, NaN]);
  });
});

describe("diffinv and fft (experiments/fuzz1351-timeseries-filter.json)", () => {
  it("diffinv: a lag or a number of differences below 1 is an error, as R", () => {
    for (const o of [{ lag: 0 }, { lag: 0.5 }, { lag: -1 }, { differences: 0 }, { differences: 0.5 }, { lag: 2, differences: -1 }]) {
      expect(() => diffinv([1, 2, 3], o)).toThrow("bad value for 'lag' or 'differences'");
    }
  });
  it("fft: a missing value makes every value NaN (R leaves some finite: NEW-ts-4)", () => {
    const r = fft([1, NaN, 3, 4, 5, 6]);
    expect([...r.re, ...r.im].every(Number.isNaN)).toBe(true);
    const c = fft({ re: [NaN, 1, 2], im: [0.5, 1, 2] }, { inverse: true });
    expect([...c.re, ...c.im].every(Number.isNaN)).toBe(true);
    const m = mvfft([[1, 2, 3], [4, NaN, 6]]);
    expect([...m[0]!.re, ...m[0]!.im].every(Number.isFinite)).toBe(true);
    expect([...m[1]!.re, ...m[1]!.im].every(Number.isNaN)).toBe(true);
  });
});

describe("spectra and ar (experiments/fuzz1351-timeseries-spec.json)", () => {
  const x = [1.2, 3.4, 2.2, 5.1, 4.4, 3.3, 2.1, 0.5, 1.9, 2.7, 3.8, 2.9];
  it("specPgram: a constant series detrended or demeaned has the spectrum 0 and NaN coherency, as R", () => {
    const c = new Array<number>(10).fill(7.03e-301);
    const r = specPgram([c, x.slice(0, 10)], { spans: 3 });
    expect(r.spec[0]!.every((v) => v === 0)).toBe(true);
    expect(r.coh[0]!.every(Number.isNaN)).toBe(true);
    expect(specPgram(new Array<number>(8).fill(5.28e293), { demean: true, detrend: false }).spec[0]!.every((v) => v === 0)).toBe(true);
  });
  it("a frequency of 0 or below is an error (R's ts())", () => {
    expect(() => cpgram(x, { frequency: 0 })).toThrow("'frequency' must be positive");
    expect(() => specAr(x, { frequency: -1 })).toThrow("'frequency' must be positive");
  });
  it("order 0: the white noise for OLS and MLE, an error for Yule-Walker and Burg, as R", () => {
    expect(specAr(x, { order: 0, method: "ols" }).method).toBe("AR (0) spectrum ");
    expect(specAr(x, { order: 0, method: "mle" }).order).toBe(0);
    expect(() => specAr(x, { order: 0 })).toThrow("'order.max' must be >= 1");
    expect(() => specAr(x, { order: 0, method: "burg" })).toThrow("'order.max' must be >= 1");
    expect(() => ar(x, { orderMax: 0, aic: false })).toThrow("'order.max' must be >= 1");
    expect(ar(x, { orderMax: 0, aic: false, method: "ols" }).order).toBe(0);
  });
  it("ar: a constant series is a zero-variance series also where its mean rounds (4.9e-300 x 50)", () => {
    expect(() => ar(new Array<number>(50).fill(4.9e-300))).toThrow("zero-variance series");
    expect(() => ar(new Array<number>(15).fill(99999993.229), { method: "burg" })).toThrow("zero-variance series");
  });
  it("spectrum with method \"ar\" applies naAction before the fit, as R's spec.ar", () => {
    const w = [NaN, ...x, NaN];
    expect(() => spectrum(w, { method: "ar" })).toThrow();
    expect((spectrum(w, { method: "ar", naAction: "omit" }) as ReturnType<typeof specAr>).spec).toEqual(specAr(x).spec);
    expect((spectrum([...x.slice(0, 5), NaN, ...x], { method: "ar", naAction: "contiguous" }) as ReturnType<typeof specAr>).spec).toEqual(specAr(x).spec);
  });
});

describe("the tests of tseries and forecast (experiments/fuzz1351-timeseries-urtest.json)", () => {
  const x = [1.2, 3.4, 2.2, 5.1, 4.4, 3.3, 2.1, 0.5, 1.9, 2.7, 3.8, 2.9, 1.1, 0.7, 2.5, 3.1];
  const collect = (f: () => unknown): string[] => {
    const w: string[] = [];
    const previous = setWarningHandler((m) => { w.push(String(m)); });
    try { f(); } finally { setWarningHandler(previous); }
    return w;
  };
  it("dmTest: forecast's checks, the negative variance and the missing differences", () => {
    expect(() => dmTest([1, 2, 3], [2, 1, 3], { h: 0 })).toThrow("h must be at least 1");
    expect(() => dmTest([1, 2], [2, 1], { h: 3 })).toThrow("h cannot be longer than the number of forecast errors");
    expect(() => dmTest([1, 2, 3], [2, 1, 3], { power: 0 })).toThrow("Variance of DM statistic is zero");
    expect(() => dmTest([NaN, NaN], [1, 2])).toThrow("all times contain an NA");
    expect(() => dmTest([-2, 4, 4, NaN, 0], [-1.128, 0.658, 0.554, -3.656, -2.653])).toThrow("time series contains internal NAs");
    // R: the warning, h = 1, the statistic 8750.653679652989 and p 7.2751110134387472e-05
    const r = dmTest([1.742, 1.742], [-0.046, 0.053], { h: 2 });
    expect(r.warnings).toEqual(["Variance is negative. Try varestimator = bartlett. Proceeding with horizon h=1."]);
    expect(r.statistic).toBeCloseTo(8750.653679652989, 8);
    expect(r.pValue / 7.2751110134387472e-05).toBeCloseTo(1, 12);
  });
  it("terasvirtaTest, runsTest, kpssTest: R's checks and constant series", () => {
    expect(() => terasvirtaTest(x, { lag: 0 })).toThrow("minimum lag is 1");
    expect(Number.isNaN(terasvirtaTest(new Array<number>(10).fill(-2.04e-6)).statistic)).toBe(true);
    expect(() => runsTest([false, NaN])).toThrow("NAs in x");
    expect(Number.isNaN(kpssTest(new Array<number>(12).fill(3.082e-300), { null: "Trend" }).statistic)).toBe(true);
  });
  it("ndiffs: alpha limited to [0.01, 0.1] with forecast's warnings", () => {
    expect(collect(() => ndiffs(x, { alpha: 0.001 }))).toEqual(["Specified alpha value is less than the minimum, setting alpha=0.01"]);
    expect(collect(() => ndiffs(x, { alpha: 0.5 }))).toEqual(["Specified alpha value is larger than the maximum, setting alpha=0.1"]);
    expect(ndiffs(x, { alpha: 0.5 })).toBe(ndiffs(x, { alpha: 0.1 }));
  });
  it("nsdiffs and ocsbTest at a frequency below 2", () => {
    expect(() => nsdiffs(x, { frequency: 1 })).toThrow("Non seasonal data");
    expect(nsdiffs(new Array<number>(16).fill(2), { frequency: 1 })).toBe(0);
    expect(collect(() => nsdiffs(x, { frequency: 0.5 }))).toEqual(["I can't handle data with frequency less than 1. Seasonality will be ignored."]);
    expect(() => ocsbTest(x, { frequency: 1 })).toThrow("Data must be seasonal");
  });
});

describe("decompositions (experiments/check1351-p2f-decomp-probe1.txt, experiments/fuzz1351-timeseries-decomp.json)", () => {
  const y = Array.from({ length: 24 }, (_, t) => Math.round((Math.sin((2 * Math.PI * (t + 1)) / 4) + 0.3 * Math.cos(1.7 * t)) * 1000) / 1000);
  it("mstl: a seasonal series of at most two periods is an error, as forecast's (n = 8 at m = 4; 9 decomposes)", () => {
    expect(() => mstl(y.slice(0, 8), { frequency: 4 })).toThrow("series is not periodic or has less than two periods");
    expect(mstl(y.slice(0, 9), { frequency: 4 }).seasonal).toHaveLength(9);
    expect(() => mstl([NaN, 3], { frequency: 1 })).toThrow("need at least two non-NA values to interpolate");
    expect(() => mstl(y, { frequency: 0 })).toThrow("'frequency' must be positive");
  });
  it("decompose without a frequency of at least 2 is an error", () => {
    expect(() => decompose([0], {} as never)).toThrow("time series has no or less than 2 periods");
    expect(() => decompose(y.slice(0, 7), { frequency: 4 })).toThrow("time series has no or less than 2 periods");
    expect(decompose(y.slice(0, 8), { frequency: 4 }).figure).toHaveLength(4);
  });
  it("stl: windows and jumps below 1 are 1, inner below 1 leaves the components 0, outer below 0 is 0; s.window is required", () => {
    const base = stl(y, { frequency: 4, sWindow: 7 });
    expect(stl(y, { frequency: 4, sWindow: 7, sJump: 0, tJump: 0, lJump: 0 }).trend).toEqual(stl(y, { frequency: 4, sWindow: 7, sJump: 1, tJump: 1, lJump: 1 }).trend);
    expect(stl(y, { frequency: 4, sWindow: 0 }).trend).toEqual(stl(y, { frequency: 4, sWindow: 1 }).trend);
    expect(stl(y, { frequency: 4, sWindow: 7, tWindow: 0 }).trend).toEqual(stl(y, { frequency: 4, sWindow: 7, tWindow: 1 }).trend);
    expect(stl(y, { frequency: 4, sWindow: 7, inner: 0.5 }).trend.every((v) => v === 0)).toBe(true);
    expect(stl(y, { frequency: 4, sWindow: 7, outer: -1 }).trend).toEqual(base.trend);
    expect(() => stl(y, { frequency: 4 } as never)).toThrow("argument \"s.window\" is missing, with no default");
  });
  it("tsoutliers: iterate below 1 is one pass; naInterp and tsoutliers check the frequency and the observed values", () => {
    const z = [...y]; z[5] = 50;
    expect(tsoutliers(z, { iterate: 0 })).toEqual(tsoutliers(z, { iterate: 1 }));
    expect(tsoutliers(z, { iterate: -1 })).toEqual(tsoutliers(z, { iterate: 1 }));
    expect(() => tsoutliers([NaN, 100])).toThrow("need at least two non-NA values to interpolate");
    expect(() => naInterp([1, NaN, 3], { frequency: -1 })).toThrow("'frequency' must be positive");
  });
});

describe("rwf (experiments/fuzz1351-timeseries-fcutil.json, case 850)", () => {
  it("a lag below 1 is an error (R stops; rStats.js's search for the previous value of the season did not end)", () => {
    expect(() => rwf([1, 2, 3, 4], { lag: 0 })).toThrow("'lag' must be at least 1");
    expect(() => rwf([1, 2, 3, 4], { lag: 0.5, drift: true })).toThrow("'lag' must be at least 1");
  });
});
