// Regression tests of the fixes of 1.35.1 P2f (time series on random inputs; briefs/check-1.35.1/p2f-done.ja.md,
// experiments/check1351-p2f-log.md). R's values are in the probes named at each test.
import { describe, expect, it } from "vitest";
import {
  accuracy, acf, ar, arima, arima0, arimaSim, autoArima, forecastArima, forecastFromArima, kalmanForecast, predictArima, stlf, stlm, structTS, tsdiag, bizdays, croston, ets, forecastEts, holt, holtWinters, hw, predictHoltWinters, ses, thetaf, boxCoxLambda, boxTest, ccf, checkresiduals, cpgram, cvLm, decompose, diffinv, dmTest, easter, fft, fourier,
  invBoxCox, kpssTest, meanf, monthdays, mstl, mvfft, naInterp, naive, ndiffs, nsdiffs, ocsbTest, pacf, runsTest, rwf, seasonaldummy, snaive, forecast, tslm,
  specAr, specPgram, spectrum, stl, terasvirtaTest, tsCV, tsoutliers,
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
    expect(() => dmTest([1, 2, 3], [2, 1, 3], { h: 0 })).toThrow("`h` must be a positive integer.");
    expect(() => dmTest([1, 2], [2, 1], { h: 3 })).toThrow("`h` can't be longer than the number of forecast errors.");
    expect(() => dmTest([1, 2, 3], [2, 1, 3], { power: 0 })).toThrow("Variance of DM statistic is zero.");
    expect(() => dmTest([NaN, NaN], [1, 2])).toThrow("all times contain an NA");
    expect(() => dmTest([-2, 4, 4, NaN, 0], [-1.128, 0.658, 0.554, -3.656, -2.653])).toThrow("time series contains internal NAs");
    // R: the warning, h = 1, the statistic 8750.653679652989 and p 7.2751110134387472e-05
    const r = dmTest([1.742, 1.742], [-0.046, 0.053], { h: 2 });
    expect(r.warnings).toEqual(["Variance is negative, proceeding with horizon `h = 1`. Try `varestimator = \"bartlett\"`."]);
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
    expect(collect(() => ndiffs(x, { alpha: 0.001 }))).toEqual(["Specified `alpha` value is less than the minimum, setting `alpha = 0.01`."]);
    expect(collect(() => ndiffs(x, { alpha: 0.5 }))).toEqual(["Specified `alpha` value is larger than the maximum, setting `alpha = 0.1`."]);
    expect(ndiffs(x, { alpha: 0.5 })).toBe(ndiffs(x, { alpha: 0.1 }));
  });
  it("nsdiffs and ocsbTest at a frequency below 2", () => {
    expect(() => nsdiffs(x, { frequency: 1 })).toThrow("`x` must be a seasonal time series.");
    expect(nsdiffs(new Array<number>(16).fill(2), { frequency: 1 })).toBe(0);
    expect(collect(() => nsdiffs(x, { frequency: 0.5 }))).toEqual(["Seasonality is not supported for data with frequency less than 1, ignoring it."]);
    expect(() => ocsbTest(x, { frequency: 1 })).toThrow("`x` must be a seasonal time series.");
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

describe("forecast's utilities (group fcutil: experiments/check1351-p2f-fcutil-probe1.txt, probe2.txt)", () => {
  const z = [-3, -2, -1.5, -1, -0.5, 0, 0.5, 1, 2, 3];
  it("invBoxCox: NaN outside the range of a negative lambda, sign-preserving for a positive one; biasadj needs fvar", () => {
    close(invBoxCox(z, -1), [0.25, 0.333333333333333, 0.4, 0.5, 0.666666666666667, 1, 2, NaN, NaN, NaN]);
    close(invBoxCox(z, 0.5), [-0.25, 0, 0.0625, 0.25, 0.5625, 1, 1.5625, 2.25, 4, 6.25]);
    close(invBoxCox(z, -1, { biasadj: true, fvar: 0.5 }), [0.2578125, 0.351851851851852, 0.432, 0.5625, 0.814814814814815, 1.5, 6, NaN, NaN, NaN]);
    // where lambda z + 1 >= 0 as R's; below, the Taylor adjustment b (1 + fvar (1 - lambda) / (2 t^2)) (R divides by b^(2 lambda))
    close(invBoxCox(z.slice(2), 2, { biasadj: true, fvar: 0.5 }).slice(3), [0.75, 1.32582521472478, 1.68393828513641, 2.21370729772479, 2.63225257988569]);
    expect(invBoxCox([-3], 0.5, { biasadj: true, fvar: 0.5 })[0]).toBeCloseTo(-0.375, 14);
    expect(() => invBoxCox(z, 0.5, { biasadj: true })).toThrow("`fvar` must be provided when `biasadj = TRUE`.");
  });
  it("boxCoxLambda: 1 for at most two periods with missing values counted; lower above upper is an error", () => {
    expect(boxCoxLambda([NaN, NaN])).toBe(1);
    expect(boxCoxLambda([3, 4, 2, 5, 3, 6, 2, 7], { frequency: 4 })).toBe(1);
    expect(boxCoxLambda([3, 4, 2, 5, 3, 6, 2, 7, 4], { frequency: 4 })).toBeCloseTo(-0.771242929466148, 4);
    expect(() => boxCoxLambda([3, 4, 2, 5, 3, 6, 2, 7], { method: "loglik", lower: 2, upper: 0.5 })).toThrow("'lower' must not exceed 'upper'");
    expect(() => boxCoxLambda([3, 4, 2, 5, 3, 6, 2, 7], { frequency: 0 })).toThrow("'frequency' must be positive");
  });
  it("rwf, naive, snaive: the forecasts start from the last observed value of the season; h below 1 is an error, a fraction truncated", () => {
    expect(naive([1, 2, NaN], { h: 2 }).mean).toEqual([2, 2]);
    close(naive([1, 2, NaN], { h: 2 }).lower.flat(), [0.7184484344553992, 0.0400360154599464, 0.1876123951263529, -0.771807648699355]);
    expect(rwf([1, 3, NaN], { drift: true, h: 2 }).mean).toEqual([5, 7]);
    expect(rwf([1, 3, 4, NaN, NaN], { drift: true, h: 2 }).mean).toEqual([5.5, 7]);
    expect(snaive([1, 2, 3, 4, 5, NaN, 7, NaN], { frequency: 4, h: 6 }).mean).toEqual([5, 2, 7, 4, 5, 2]);
    expect(naive([1, 2, 4], { h: 2.5 }).mean).toEqual([4, 4]);
    expect(meanf([1, 2, 4], { h: 1.5 }).mean).toHaveLength(1);
    for (const h of [-1, 0, 0.5]) {
      expect(() => naive([1, 2, 4], { h })).toThrow("'h' must be at least 1");
      expect(() => meanf([1, 2, 4], { h })).toThrow("'h' must be at least 1");
      expect(() => tsCV([1, 2, 4, 5], (y, k) => rwf(y, { h: k }).mean, { h })).toThrow("'h' must be at least 1");
    }
    expect(() => snaive([1, 2, 4, 5], {} as never)).toThrow("'frequency' is required");
    // without an observed step the intervals are NaN, without an observed value the forecasts too (as R's)
    expect(naive([NaN, 5], { h: 1 }).mean).toEqual([5]);
    expect(naive([NaN, 5], { h: 1 }).lower[0]!.every(Number.isNaN)).toBe(true);
    expect(meanf([NaN, NaN]).mean.every(Number.isNaN)).toBe(true);
  });
  it("seasonaldummy: a start of 0 is the last period of the cycle before; frequencies below 2, n and h below 1 are errors", () => {
    expect(seasonaldummy({ frequency: 4, n: 5, start: 0 }).flat()).toEqual([0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0]);
    expect(seasonaldummy({ frequency: 4, n: 1, h: 2 }).flat()).toEqual([0, 0, 1, 0, 0, 1]);
    expect(() => seasonaldummy({ frequency: 1, n: 5 })).toThrow("`x` must be a seasonal time series.");
    expect(() => seasonaldummy({ frequency: 0.5, n: 5 })).toThrow("`x` must be a seasonal time series.");
    expect(() => seasonaldummy({ frequency: 4, n: 5, h: 0 })).toThrow("one or more observations");
  });
  it("fourier: K, n and h below 1 and frequencies of 0 or below are errors", () => {
    expect(() => fourier({ frequency: 12, n: 5 } as never)).toThrow("'K' must be at least 1");
    expect(() => fourier({ frequency: 12, n: 5, K: 0 })).toThrow("'K' must be at least 1");
    expect(() => fourier({ frequency: 12, n: 0, K: 1 })).toThrow("one or more observations");
    expect(() => fourier({ frequency: 12, n: 5, K: 2, h: 0 })).toThrow("'h' must be at least 1");
    expect(() => fourier({ frequency: 0, n: 5, K: 1 })).toThrow("'frequency' must be positive");
    expect(fourier({ frequency: 12, n: 5, K: 2, h: 1.5 }).columns.map((c) => c.length)).toEqual([1, 1, 1, 1]);
  });
  it("the calendar functions: the years 0 to 99 are those years (Date.UTC made them 1900 to 1999); n below 1 is an error", () => {
    // monthdays of year 0, a leap year of the proleptic Gregorian calendar (1900 is not)
    expect(monthdays({ startYear: 0, n: 2 })).toEqual([31, 29]);
    expect(monthdays({ startYear: 1, startPeriod: 1, n: 4 })).toEqual([31, 28, 31, 30]);
    expect(easter({ startYear: 1000, startPeriod: 3, n: 4 })).toEqual([1, 0, 0, 0]);
    expect(bizdays({ startYear: 1000, startPeriod: 3, n: 4 })).toEqual([20, 22, 21, 21]);
    for (const f of [monthdays, easter, bizdays]) expect(() => f({ startYear: 2024, n: 0 })).toThrow("one or more observations");
  });
  it("accuracy: the seasonal lag is the frequency rounded half to even; below 1 and no observed error are errors", () => {
    const y = [19.8, 21.3, 20.1, 22.4, 19.9, 20.7, 21.8, 20.2];
    const fitted = y.map(() => 20.775);
    const mase = (f: number) => accuracy({ y, fitted }, { frequency: f }).training.MASE;
    expect(mase(1.5)).toBe(mase(2));
    expect(mase(2.5)).toBe(mase(2));
    expect(() => mase(0.5)).toThrow("'frequency' must be at least 1");
    expect(() => accuracy({ y: [1, 2, 3], fitted: [NaN, NaN, NaN] })).toThrow("no observed error");
  });
  it("cvLm: rows with a missing value left out, a constant response fitted exactly, NaN for saturated models", () => {
    const x1 = [[-1.133], [1.004], [0.3], [0.7], [0.2]];
    const r = cvLm(x1, [5, NaN, 4, 7, 6]);
    close([r.CV, r.AIC, r.AICc, r.BIC, r.AdjR2], [8.341748976277762, 6.153917043895709, Infinity, 4.312800127255381, -0.247075010640232], 1e-12);
    const warnings: string[] = [];
    const previous = setWarningHandler((w) => { warnings.push(String(w)); });
    let c: ReturnType<typeof cvLm>;
    try { c = cvLm(x1, [100000033.217, 100000033.217, 100000033.217, 100000033.217, 100000033.217]); } finally { setWarningHandler(previous); }
    expect([c.CV, c.AIC, c.AICc, c.BIC]).toEqual([0, -Infinity, -Infinity, -Infinity]);
    expect(c.AdjR2).toBeNaN();
    expect(warnings).toEqual(["essentially perfect fit: summary may be unreliable"]);
    const s = cvLm([[-1.133, 0.3], [1.004, 0.7]], [5, 6]);
    expect(s.CV).toBeNaN();
    expect(s.AdjR2).toBeNaN();
  });
  it("checkresiduals: missing residuals interpolated (R's statistic of a series with NA); a negative df is an error", () => {
    const x15 = [2, -2, 0, NaN, 4, 0, -2, -2, -2, -4, 247.26, -4, 0, 4, 0];
    const r = checkresiduals(x15, { frequency: 12 });
    close([r.statistic, r.parameter, r.pValue], [0.465305430654286, 3, 0.926444798590755], 1e-12);
    const r5 = checkresiduals([-0.21, 0.117, -0.183, NaN, -0.21], { frequency: 4 });
    close([r5.statistic, r5.parameter, r5.pValue], [1.38913905045029, 3, 0.708082561612837], 1e-12);
    expect(() => checkresiduals(x15, { df: -1 })).toThrow("'df' must be at least 0");
    expect(() => checkresiduals(x15, { frequency: 0 })).toThrow("'frequency' must be positive");
  });
});

describe("exponential smoothing (group expsmooth: experiments/check1351-p2f-expsmooth-probe1.txt)", () => {
  const x = Array.from({ length: 40 }, (_, t) => 20 + Math.sin(t * 1.3) + 0.05 * t + 2 * Math.sin((2 * Math.PI * (t + 1)) / 4));
  it("ets with damped unset tries both trends for a given trend letter too (R's ETS(A,Ad,A) for model AAA)", () => {
    const both = ets(x, { frequency: 4, model: "AAN" });
    const fits = [true, false].map((damped) => ets(x, { frequency: 4, model: "AAN", damped }));
    expect(both.aicc).toBe(Math.min(...fits.map((f) => f.aicc)));
  });
  it("ets: fixed parameters outside the usual bounds cannot be fitted; nmse must be in 1..30; h below 1 is an error", () => {
    for (const alpha of [-1, 0, 1, 2]) expect(() => ets(x, { frequency: 4, model: "ANN", alpha })).toThrow("no model able to be fitted");
    expect(() => ets(x, { frequency: 4, model: "AAN", damped: true, phi: 0.5 })).toThrow("no model able to be fitted");
    expect(() => ets(x, { frequency: 4, model: "AAA", damped: false, alpha: 0.2, beta: 0.5 })).toThrow("no model able to be fitted");
    expect(ets(x, { frequency: 4, model: "ANN", alpha: 0.5 }).par.alpha).toBe(0.5);
    for (const nmse of [-1, 0, 0.5, 31]) expect(() => ets(x, { frequency: 4, model: "ANN", nmse })).toThrow("`nmse` must be between 1 and 30.");
    const f = ets(x, { frequency: 4, model: "ANN" });
    for (const h of [-1, 0, 0.5]) expect(() => forecastEts(f, { h })).toThrow("`h` must be positive.");
    expect(forecastEts(f, { h: 1.5 }).mean).toHaveLength(1);
    expect(() => ses(x, { h: 0 })).toThrow("'h' must be at least 1");
  });
  it("holtWinters and croston check their parameters as R's", () => {
    for (const a of [-1, 2]) expect(() => holtWinters(x, { frequency: 4, alpha: a })).toThrow("must be within the unit interval");
    expect(() => holtWinters(x, { frequency: 4, beta: 2 })).toThrow("must be within the unit interval");
    expect(() => holtWinters(x, { frequency: 4, alpha: 0 })).toThrow("cannot fit models without level");
    const y = x.map((v) => (v < 20 ? 0 : v));
    for (const alpha of [-1, 2]) expect(() => croston(y, { alpha })).toThrow("`alpha` must be between 0 and 1.");
    expect(croston(y, { alpha: 0 }).mean[0]).toBeGreaterThan(0);
  });
});

describe("exponential smoothing, continued (p2i: experiments/check1351-p2i-expsmooth-probe1.txt and the cases of experiments/fuzz1351-timeseries-expsmooth.json)", () => {
  const x = Array.from({ length: 30 }, (_, t) => 20 + Math.sin(t * 1.3) + 0.05 * t);
  it("ets: a constant series with no model given is R's simple exponential smoothing (alpha 0.99999, no likelihood); a model given is not", () => {
    const k = new Array<number>(20).fill(20);
    const f = ets(k);
    expect(f.method).toBe("Simple exponential smoothing");
    expect(f.par.alpha).toBe(0.99999);
    expect([f.loglik, f.aicc]).toEqual([NaN, NaN]);
    expect(f.sigma2).toBe(0);
    expect(ets(k, { model: "ZZZ" }).method).not.toBe("Simple exponential smoothing");
    expect(ets([...k.slice(0, 5), NaN, ...k.slice(5)]).method).not.toBe("Simple exponential smoothing");
  });
  it("ets: fixed parameters outside the usual bounds are an error whether the model has the component or not", () => {
    for (const o of [{ beta: -1 }, { beta: 0 }, { gamma: 2 }, { phi: 0 }, { model: "ANN", phi: 0.5 }, { model: "ANN", alpha: 0.2, beta: 0.5 }, { model: "ANN", alpha: 0.5, gamma: 0.9 }]) {
      expect(() => ets(x, o)).toThrow("no model able to be fitted");
    }
    expect(ets(x, { model: "ANN", beta: 0.1, gamma: 0.1, phi: 0.9 }).method).toBe("ETS(A,N,N)");
  });
  it("ets: R's forbidden combinations of the letters and seasonal letters on non-seasonal data", () => {
    expect(() => ets(x, { model: "ANN", damped: true })).toThrow("Forbidden model combination.");
    expect(() => ets(x, { model: "AMN" })).toThrow("Forbidden model combination.");
    expect(() => ets(x, { frequency: 4, model: "MNM", additiveOnly: true })).toThrow("Forbidden model combination.");
    expect(() => ets(x, { model: "ANA" })).toThrow("Can't fit a seasonal model to non-seasonal data.");
    expect(ets(x, { model: "ANZ" }).method).toBe("ETS(A,N,N)");
    expect(() => ets(x, { model: "ZZN", damped: true })).not.toThrow();
    expect(() => ets(x, { frequency: 0 })).toThrow("'frequency' must be positive");
  });
  it("a constant fit has sigma2 0: intervals of one value and simulated paths of a constant (R's), not NaN", () => {
    const s = ses([21.816], { h: 1, alpha: 0.5, level: [50, 90] });
    expect([...s.lower[0]!, ...s.upper[0]!]).toEqual([21.816, 21.816, 21.816, 21.816]);
    const k = new Array<number>(4).fill(1.9457817077636719e295);
    expect(forecastEts(ets(k, { frequency: 4, model: "MMN" }), { h: 6, npaths: 2, seed: 0.5 }).mean).toEqual(new Array<number>(6).fill(1.9457817077636719e295));
  });
  it("holtWinters: R's checks of the frequency and of the length; start values given at unit scale for a tiny series (R's SSE)", () => {
    expect(() => holtWinters(x)).toThrow("time series has no or less than 2 periods");
    expect(() => holtWinters(x, { frequency: 0.5, gamma: 0.5 })).toThrow("time series has no or less than 2 periods");
    expect(() => holtWinters(x, { gamma: 0 })).toThrow("time series has no or less than 2 periods");
    expect(() => holtWinters(x, { frequency: 0, gamma: false })).toThrow("'frequency' must be positive");
    expect(() => holtWinters([21], { beta: false, gamma: false })).toThrow("'ts' object must have one or more observations");
    expect(() => holtWinters([21, 22], { gamma: false })).toThrow("'ts' object must have one or more observations");
    // cases 119 and 4: R's SSE 0.33203125 and 1.578125 (rStats.js overflowed the start values divided by 2^-1013 to Infinity)
    const t = 1.5804290771484373e-305;
    close([holtWinters([t, t, t, t, t], { alpha: 0.5, beta: false, gamma: false, lStart: 0.5 }).SSE], [0.33203125]);
    close([holtWinters([2e-299, 1.8e-299, 1.2e-299, 5.6378e-298, 2.4e-299], { alpha: 0.5, beta: 0, gamma: false, bStart: 0.5 }).SSE], [1.578125]);
    expect(() => predictHoltWinters(holtWinters(x, { gamma: false }), { nAhead: 0.5 })).toThrow("'n.ahead' must be at least 1");
  });
  it("holt, hw and thetaf: R's checks; holt's warnings for a damped trend", () => {
    expect(() => holt([21])).toThrow("At least two observations are required to estimate the trend.");
    expect(() => thetaf([21])).toThrow("at least two values are needed");
    expect(() => thetaf(x, { frequency: 0 })).toThrow("'frequency' must be positive");
    const w: string[] = [];
    const previous = setWarningHandler((m) => { w.push(...(Array.isArray(m) ? m : [String(m)])); });
    try { holt([20, 22, 21, 23, 22], { damped: true, h: 1 }); holt(x, { damped: true, initial: "simple", h: 1 }); } finally { setWarningHandler(previous); }
    expect(w.join("|")).toMatch(/Not enough data to use damping.*Damped Holt's method requires optimal initialization/s);
    // initial = "simple" with a missing value in the first two periods (case 584: a constant, R's forecasts the constant)
    const k = new Array<number>(49).fill(1e8); k[19] = NaN;
    expect(hw(k, { frequency: 12, initial: "simple", h: 2 }).mean).toEqual([1e8, 1e8]);
  });
});

describe("ar (p2i: the cases of experiments/fuzz1351-timeseries-arsim.json)", () => {
  it("OLS without demean fits no intercept (case 209: R's residuals are the series, var.pred 10000003800000384)", () => {
    const r = ar([100000016, 100000014, 100000026, 100000020], { method: "ols", orderMax: 0, demean: false });
    expect(r.residuals).toEqual([100000016, 100000014, 100000026, 100000020]);
    expect(Math.abs(r.varPred / 10000003800000384 - 1)).toBeLessThan(1e-14);
    expect(r.xIntercept).toBeUndefined();
  });
  it("a given order.max is truncated and must be below the number of values; OLS and MLE with aic false fit order.max alone", () => {
    const x = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3, 2, 3, 8, 4];
    expect(ar(x, { method: "ols", orderMax: 0.5 }).order).toBe(0);
    expect(() => ar([1, 2], { method: "burg", orderMax: 2 })).toThrow("'order.max' must be < 'n.used'");
    // case 12: R's aic is the one element 0
    const r12 = ar([100000000.00001858, 100000000.00001858], { method: "ols", aic: false, demean: false, varMethod: 2 });
    expect([r12.order, r12.aic, r12.ar]).toEqual([1, [0], [1]]);
    expect(ar(x, { method: "mle", orderMax: 2, aic: false }).aic).toEqual([0]);
  });
  it("Burg without demean refuses a constant (R's zero-variance series); OLS of a constant: the exact fits' AIC 0, not NaN", () => {
    const k = new Array<number>(20).fill(7);
    expect(() => ar(k, { method: "burg", demean: false })).toThrow("zero-variance series");
    // (R gives the singular orders Inf with its warning: NEW-ts-7)
    expect(ar(k, { method: "ols", orderMax: 2 }).aic).toEqual([0, 0, 0]);
  });
  it("arimaSim keeps R's stream (experiments/fuzz1351-timeseries-arsim.json: every case of arima.sim matches)", () => {
    expect(arimaSim({ ar: [0.5] }, 3, { innov: [1, 2, 3], startInnov: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }).length).toBe(3);
  });
});

describe("ARIMA and state space (p2j: experiments/fuzz1351-timeseries-{arima,kalman}.json and check1351-p2j-*-probe*.txt)", () => {
  const x = [20.3, 21.1, 19.8, 20.6, 21.4, 20.2, 19.9, 20.8, 21.3, 20.1, 20.5, 21.0];
  it("arima: xregNames one per column, a seasonal object needs an order, a seasonal period of at least 1, frequency > 0", () => {
    expect(() => arima(x, { order: [1, 0, 0], xregNames: ["u"] })).toThrow("'xregNames' must have one name per column");
    // R: "'seasonal' must be a list with component 'order'" (probe 1, case F)
    expect(() => arima(x, { order: [1, 0, 0], seasonal: { period: 4 } })).toThrow("must be a list with component 'order'");
    // R crashes for -1 with a seasonal AR part, fits a lag 0 for 0, is singular for 0.5 (probe 1: A, B, C)
    expect(() => arima(x, { order: [1, 0, 1], seasonal: { order: [1, 0, 0], period: 0 } })).toThrow("the seasonal period must be at least 1");
    expect(arima(x, { order: [1, 0, 0], seasonal: { order: [0, 0, 0], period: -1 } }).coef.length).toBe(2);
    expect(() => arima(x, { frequency: 0 })).toThrow("'frequency' must be positive");
    expect(() => arima0(x, { frequency: -1 })).toThrow("'frequency' must be positive");
  });
  it("arima: too few non-missing observations after differencing, as R (probe 2)", () => {
    expect(() => arima([20.1], { order: [0, 1, 0] })).toThrow("too few non-missing observations");
    expect(() => arima([20.1, NaN], { order: [0, 1, 1] })).toThrow("too few non-missing observations");
    expect(() => arima([20.1, NaN, 20.5], { seasonal: { order: [0, 1, 0], period: 2 } })).toThrow("too few non-missing observations");
    expect(arima([20.1, 20.5], { order: [0, 1, 0] }).nobs).toBe(1);
  });
  it("arima takes the seasonal order as an array (the generated check of the nested options took it for an object: \"unknown option 'seasonal.0'\")", () => {
    const a = arima(x, { order: [1, 0, 0], seasonal: [0, 1, 1], frequency: 4 });
    const o = arima(x, { order: [1, 0, 0], seasonal: { order: [0, 1, 1] }, frequency: 4 });
    expect(a.arma).toEqual([1, 0, 0, 1, 4, 0, 1]);
    expect(a.coef).toEqual(o.coef);
    expect(() => arima(x, { seasonal: { order: [0, 1, 1], perid: 4 } as never })).toThrow("unknown option 'seasonal.perid'");
  });
  it("arima's arma has the period truncated (R's as.integer; frequency 0.5: 0)", () => {
    expect(arima(x, { order: [0, 0, 1], frequency: 0.5 }).arma[4]).toBe(0);
  });
  it("predictArima warns \"NaNs produced\" for a negative sigma2, as R's sqrt", () => {
    const p = predictArima(arima(x, { order: [1, 0, 0] }), 2, { sigma2: -1 });
    expect(p.se.every(Number.isNaN)).toBe(true);
    expect(p.warnings).toContain("NaNs produced");
  });
  it("arima0: R's warning and the exact likelihood with missing values; no warning for a degenerate simplex", () => {
    const y = [...x];
    y[3] = NaN;
    expect(arima0(y, { order: [1, 0, 0] }).warnings).toEqual(["NAs present: setting 'delta' to -1"]);
    expect(arima0(y, { order: [1, 0, 0], delta: -1 }).warnings).toEqual([]);
  });
  it("kalmanForecast with update leaves Pn as given (R: mod_Pn 2 after 10 steps of a local level)", () => {
    const mod = { T: [[1]], Z: [1], h: 0, V: [[0.3]], a: [20], P: [[2]], Pn: [[2]] };
    const f = kalmanForecast(10, mod, { update: true });
    expect(f.mod!.Pn).toEqual([[2]]);
    expect(f.mod!.P[0]![0]).toBeCloseTo(5, 12);
  });
  it("structTS: frequency > 0, an exactly constant series refused, optim's warning passed on with R's quotes", () => {
    expect(() => structTS(x, { frequency: -1 })).toThrow("'frequency' must be positive");
    expect(() => structTS(new Array<number>(30).fill(65.801), { type: "level" })).toThrow("the series is constant");
    const s = structTS(x, { type: "level", optimControl: { reltol: 1e-4, lmm: 0 } });
    expect(s.warnings).toEqual(["method L-BFGS-B uses 'factr' (and 'pgtol') instead of 'reltol' and 'abstol'", "possible convergence problem: 'optim' gave code = 52 and message ‘ERROR: M .LE. 0’"]);
  });
  it("tsdiag: gofLag must be positive, lags 1:gofLag as R's (one for 0.5, two for 2.5), the band over the whole length", () => {
    const f = arima(x, { order: [1, 0, 0] });
    expect(() => tsdiag(f, { gofLag: 0 })).toThrow("'gofLag' must be positive");
    expect(tsdiag(f, { gofLag: 0.5 }).pValues.length).toBe(1);
    expect(tsdiag(f, { gofLag: 2.5 }).pValues.length).toBe(2);
    const y = [...x];
    y[4] = NaN;
    expect(tsdiag(arima(y, { order: [1, 0, 0] })).acfBand).toBeCloseTo(1.959963984540054 / Math.sqrt(12), 14);
  });
});

describe("forecast's ARIMA and STL (p2j: experiments/fuzz1351-timeseries-{fcarima,fcstl}.json)", () => {
  const x = [20.3, 21.1, 19.8, 20.6, 21.4, 20.2, 19.9, 20.8, 21.3, 20.1, 20.5, 21.0, 20.7, 21.2, 19.6, 20.4];
  it("forecastArima drops the seasonal order at frequency 1 (R: seasonal (0, 1, 1) fits neither sma1 nor a difference)", () => {
    const f = forecastArima(x, { seasonal: [0, 1, 1], frequency: 1 });
    expect(f.arma).toEqual([0, 0, 0, 0, 1, 0, 0]);
    expect(f.coefNames).toEqual(["intercept"]);
  });
  it("forecastFromArima: h below 1 an error (R: \"non-conformable arguments\"), a fraction truncated", () => {
    const f = forecastArima(x, { order: [1, 0, 0] });
    expect(() => forecastFromArima(f, { h: 0.5 })).toThrow("'h' must be at least 1");
    expect(forecastFromArima(f, { h: 2.7 }).mean.length).toBe(2);
  });
  it("autoArima: a constant series is ARIMA(0,0,0) with its mean whatever the options; stationary overrides d and D; one value fitted (forecast 9.1.0)", () => {
    const k = new Array<number>(30).fill(17.357);
    const a = autoArima(k, { d: 2, frequency: 4, xreg: [k.map((_, i) => i)], lambda: 0.5 });
    expect([a.arma, a.coef, a.sigma2, a.loglik]).toEqual([[0, 0, 0, 0, 4, 0, 0], [17.357], 0, Infinity]);
    expect(autoArima(x, { d: 2, stationary: true }).arma[5]).toBe(0);
    // forecast 9.1.0 fits one observed value (9.0.2 stopped: "Not enough data to proceed."; B10d, experiments/w148/b10d/
    // 04-autoarima-short.txt, 04b): its mean, or no mean with a missing value after it (sigma2 the value squared)
    const one = autoArima([5]);
    expect(one.coef).toEqual([5]); expect(one.sigma2).toBe(0);
    expect(autoArima([NaN, 20.1]).coef).toEqual([20.1]);
    const trailing = autoArima([20.1, NaN]);
    expect(trailing.coef).toEqual([]); expect(trailing.sigma2).toBeCloseTo(404.01, 10);
    expect(() => autoArima([NaN, NaN])).toThrow("at least 1 observation");
  });
  it("stlf and stlm: not seasonal, or two periods or fewer: R's errors", () => {
    expect(() => stlf(x, { frequency: 1 })).toThrow("`y` must be a seasonal time series.");
    expect(() => stlm(x, { frequency: 8 })).toThrow("series is not periodic or has less than two periods");
    expect(stlf(x.slice(0, 9), { frequency: 4, h: 2 }).mean.length).toBe(2);
  });
});

describe("forecast of a short series and tslm (p2k: experiments/fuzz1351-timeseries-fcstl.json, check1351-p2k-forecast-short1.txt)", () => {
  it("forecast of at most three values is meanf's, whatever the frequency (R: \"Mean\", NA limits for one observed value)", () => {
    const f = forecast([20, 21.3, 19.6], { frequency: 12, h: 2 });
    expect(f.method).toBe("Mean");
    close(f.mean, [20.3, 20.3]);
    // R: lower 18.364752, upper 22.235248 (80%)
    expect(f.lower[0]![0]).toBeCloseTo(18.364752, 6);
    expect(f.upper[0]![0]).toBeCloseTo(22.235248, 6);
    const one = forecast([20], { h: 1 });
    expect([one.method, one.mean[0], Number.isNaN(one.lower[0]![0]!)]).toEqual(["Mean", 20, true]);
    expect(forecast([20, 21.3, 19.6, 22.1], { h: 1 }).method).toBe("ETS(A,N,N)");
  });
  it("tslm: season asked of a series that is not seasonal, or of one season, is R's error; frequency > 0", () => {
    const y = [20.3, 21.1, 19.8, 20.6, 21.4, 20.2];
    expect(() => tslm(y, { season: true })).toThrow("Non-seasonal data can't be modelled using a seasonal factor.");
    expect(() => tslm(y, { frequency: 0 })).toThrow("'frequency' must be positive");
    expect(tslm(y).coefficientNames).toEqual(["(Intercept)", "trend"]);
    expect(() => tslm([9007], { frequency: 12 })).toThrow("contrasts can be applied only to factors with 2 or more levels");
    expect(tslm([9007], { trend: false, season: false }).coefficients).toEqual([9007]);
  });
  it("tslm: the seasons without an observed value are dropped, the fitted values keep the missing ones (R's names season3..season5)", () => {
    const m = tslm([1.9e-5, NaN, 2.1e-5, 2.6e-4, 2.2e-5], { frequency: 12, trend: false });
    expect(m.coefficientNames).toEqual(["(Intercept)", "season3", "season4", "season5"]);
    expect(m.fitted.length).toBe(5);
    expect(Number.isNaN(m.fitted[1]!)).toBe(true);
    expect(m.residuals.filter((v) => !Number.isNaN(v))).toEqual([0, 0, 0, 0]);
  });
  it("tslm: no summary warning (R's tslm gives none for an exact fit); a constant series has residuals exactly 0", () => {
    const k = new Array<number>(8).fill(2.3219108581542972e295);
    const m = tslm(k, { frequency: 4, trend: false, season: false });
    expect(m.warnings).toEqual([]);
    expect(m.residuals.every((v) => v === 0)).toBe(true);
  });
});

describe("auto.arima's options, Box-Cox's lambda and stlm (p2k: experiments/check1351-p2k-*.txt, fuzz1351-timeseries-fcarima.json)", () => {
  // the series of experiments/check1351-p2k-autoarima-probe1.R (40 values, frequency 4)
  const z = [21.172, 22.517, 20.106, 18.873, 21.649, 22.778, 19.761, 18.299, 21.026, 23.006, 20.468, 18.652, 20.437, 22.381,
    19.918, 17.716, 20.884, 22.663, 20.231, 18.988, 21.592, 23.389, 20.879, 19.204, 21.453, 22.512, 19.738, 18.477, 20.703,
    22.893, 20.615, 18.882, 21.299, 23.172, 20.152, 18.517, 20.926, 22.718, 20.433, 19.011];
  it("d and D: negative or in (0, 1) an error, a fraction above 1 truncated (R: d 1.5 fits d = 1 and warns); D ignored when not seasonal", () => {
    expect(() => autoArima(z, { frequency: 4, d: -1 })).toThrow("'d' must not be negative");
    expect(() => autoArima(z, { frequency: 4, d: 0.5 })).toThrow("bad value for 'lag' or 'differences'");
    expect(() => autoArima(z, { frequency: 4, D: 0.5 })).toThrow("bad value for 'lag' or 'differences'");
    expect(() => autoArima(z, { frequency: 4, D: -1 })).toThrow("'D' must not be negative");
    const f = autoArima(z, { frequency: 4, d: 1.5 });
    expect(f.arma.slice(5)).toEqual([1, 1]);
    expect(f.warnings).toContain("Three or more differences are not recommended. Consider reducing the total number of differences.");
    expect(autoArima(z, { frequency: 4, D: 2.5 }).warnings).toEqual(["More than one seasonal difference is not recommended. Consider using only one seasonal difference."]);
    expect(autoArima(z, { D: 0.5 }).arma).toEqual(autoArima(z).arma);
  });
  it("negative maximum orders are 0 (as R's), a negative nmodels R's error, alpha limited with ndiffs' warnings", () => {
    expect(autoArima(z, { frequency: 4, maxSeasonalP: -1 }).arma).toEqual([0, 1, 0, 0, 4, 0, 1]);
    expect(autoArima(z, { frequency: 4, maxQ: -1 }).arma).toEqual(autoArima(z, { frequency: 4, maxQ: 0 }).arma);
    expect(() => autoArima(z, { frequency: 4, nmodels: -1 })).toThrow("invalid 'nrow' value (< 0)");
    expect(autoArima(z, { frequency: 4, alpha: 0 }).warnings).toEqual(["Specified `alpha` value is less than the minimum, setting `alpha = 0.01`."]);
    expect(autoArima(z, { frequency: 4, alpha: 2 }).warnings).toEqual(["Specified `alpha` value is larger than the maximum, setting `alpha = 0.1`."]);
  });
  it("regressors whose differenced series has no complete observation: R's lm error", () => {
    expect(() => autoArima([20.1, NaN, 20.5, 21.2], { d: 2, xreg: [[0.25, 0.5, 0.75, 1]] })).toThrow("0 (non-NA) cases");
  });
  it("lambda \"auto\" of Arima and auto.arima: Guerrero's lambda on [-0.9, 2] (R -0.8999268; BoxCox.lambda's default -0.9999242)", () => {
  const x = [1.7444610595703127e-05, 2.6007652282714845e-05, 2.0194053649902344e-05, 1.8210411071777343e-05,
    1.6440391540527344e-05, 2.654552459716797e-05, 2.266216278076172e-05, 0.00068658161163330077,
    1.7560958862304689e-05, 1.2740135192871094e-05, 1.3548851013183594e-05, 1.632976531982422e-05,
    1.5443801879882812e-05, 1.4635086059570313e-05, 1.2957572937011719e-05, 2.5466918945312501e-05,
    2.2603988647460939e-05, 2.0664215087890624e-05, 2.8768539428710938e-05, 2.4993896484374998e-05,
    2.4925231933593749e-05, 1.9383430480957031e-05, 2.0496368408203126e-05, 2.175617218017578e-05,
    2.1937370300292969e-05, 1.6549110412597658e-05];
    expect(boxCoxLambda(x, { frequency: 4 })).toBeCloseTo(-0.9999242, 6);
    expect(forecastArima(x, { frequency: 4, order: [1, 0, 0], lambda: "auto" }).lambda).toBeCloseTo(-0.8999268, 6);
    expect(autoArima(x, { frequency: 4, lambda: "auto" }).lambda).toBeCloseTo(-0.8999268, 6);
  });
  it("boxCoxLambda of data not strictly positive searches from 0 (R 4.102259e-05 with any lower bound up to 0, R's warning)", () => {
  const y = [2.09808349609375e-05, -5.7220458984375e-06, -0, 1.9073486328125e-06, 7.62939453125e-06,
    1.1444091796875e-05, 9.5367431640625e-06, 1.33514404296875e-05, 1.52587890625e-05, 1.52587890625e-05,
    3.814697265625e-06, 7.62939453125e-06, 9.5367431640625e-06, 9.5367431640625e-06, 7.62939453125e-06,
    5.7220458984375e-06, 7.62939453125e-06, 9.5367431640625e-06, 9.5367431640625e-06, 1.1444091796875e-05,
    2.86102294921875e-05, 2.47955322265625e-05, 3.4332275390625e-05, 3.4332275390625e-05, 3.62396240234375e-05,
    3.4332275390625e-05, 3.0517578125e-05, 2.86102294921875e-05, 2.86102294921875e-05, 1.71661376953125e-05,
    1.71661376953125e-05, 1.33514404296875e-05, 1.71661376953125e-05, 1.71661376953125e-05, 1.71661376953125e-05,
    1.9073486328125e-05, 2.288818359375e-05, 3.0517578125e-05, 3.0517578125e-05, 3.0517578125e-05, 3.0517578125e-05,
    2.47955322265625e-05, 2.47955322265625e-05, 2.6702880859375e-05, 2.47955322265625e-05, 2.47955322265625e-05,
    2.09808349609375e-05, 1.9073486328125e-05, 1.71661376953125e-05, 2.09808349609375e-05, 2.09808349609375e-05,
    2.09808349609375e-05, 2.09808349609375e-05, 2.09808349609375e-05, 2.09808349609375e-05, 2.09808349609375e-05,
    2.288818359375e-05, 0.0012474822998046874, 2.09808349609375e-05];
    expect(boxCoxLambda(y)).toBeCloseTo(4.102259e-5, 10);
    expect(boxCoxLambda(y, { lower: 0.5 })).toBeCloseTo(0.5000585, 6);
    expect(autoArima(y, { lambda: "auto", stationary: true, maxP: 0, maxQ: 0 }).warnings).toContain("Guerrero's method for selecting a Box-Cox parameter (`lambda`) is given for strictly positive data.");
  });
  it("stlm: the residuals are the model's on the Box-Cox scale; biasadj adjusts the fitted values by their variance (R, probe stlm-lambda1)", () => {
    // R's ets fit of this series stops 2e-6 (relative) apart from rStats.js's, so the scales are checked exactly by
    // their relations: R's residuals are BoxCox(y) - BoxCox(fitted) (0.0044510697, -0.051349332, 0.033359632: the
    // Box-Cox scale, not y - fitted) and its biasadj fitted values the plain ones times 1 + var(residuals) (1 - lambda) /
    // (2 (lambda w + 1)^2) (21.15152423 -> 21.15289922 with var 0.0054999605)
    const y = z.slice(0, 24);
    const s = stlm(y, { frequency: 4, lambda: 0.5 });
    const bc = (v: number): number => (Math.sqrt(v) - 1) / 0.5;
    close(s.residuals, y.map((v, i) => bc(v) - bc(s.fitted[i]!)), 1e-12);
    expect(Math.max(...s.residuals.map(Math.abs))).toBeLessThan(0.2);
    const b = stlm(y, { frequency: 4, lambda: 0.5, biasadj: true });
    const mu = s.residuals.reduce((a, v) => a + v, 0) / 24;
    const v = s.residuals.reduce((a, r) => a + (r - mu) ** 2, 0) / 23;
    close(b.fitted, s.fitted.map((f) => f * (1 + (v * 0.5) / (2 * f))), 1e-12);
  });
});
