// 1.32.0: structTS, tsSmooth, tsdiag against R (experiments/ts132-structts1..4.json, ts132-kalman5.json,
// ts132-tsdiag.json, ts132-log.md 6-8; Decisions 10-13, 18).
import { describe, expect, it } from "vitest";
import { structTS, tsSmooth, tsdiag } from "../src/timeseries/structTS.js";
import { arima } from "../src/timeseries/arima.js";
import { kalmanSmooth } from "../src/timeseries/kalman.js";
import { experimentR } from "./helpers/experimentFixture.js";

const load = (f: string): any => experimentR(f);
const S1 = load("ts132-structts1"), S3 = load("ts132-structts3"), S4 = load("ts132-structts4"), K5 = load("ts132-kalman5"), TD = load("ts132-tsdiag"), D = load("ts132-data");
const lg = (a: number[]): number[] => a.map(Math.log10);
// variances to 1e-4 relative (R's optimiser stops at 1e7 eps; Decisions 10), zero where R's is zero
const coefClose = (a: number[], b: number[], what: string): void => a.forEach((v, i) => expect(Math.abs(v - b[i]!), `${what}[${i}] ${v} vs ${b[i]}`).toBeLessThanOrEqual(1e-4 * Math.max(...b.map(Math.abs)) + 1e-4 * Math.abs(b[i]!)));

describe("structTS", () => {
  const cases: [string, number[], "level" | "trend" | "BSM", number][] = [
    ["nile_level", D.Nile, "level", 1], ["nile_trend", D.Nile, "trend", 1], ["ukgas_trend", lg(D.UKgas), "trend", 4], ["ukgas_bsm", lg(D.UKgas), "BSM", 4],
    ["jj_bsm", lg(D.JohnsonJohnson), "BSM", 4], ["airp_bsm", D.AirPassengers.map(Math.log), "BSM", 12], ["lh_level", D.lh, "level", 1], ["lh_trend", D.lh, "trend", 1],
  ];
  it.each(cases)("%s: variances, loglik, residuals, fitted", (key, y, type, frequency) => {
    const f = structTS(y, { type, frequency }), e = S1[key];
    coefClose(Object.values(f.coef), e.coef, key);
    expect(Object.keys(f.coef)).toEqual(e.coefnames);
    expect(Math.abs(f.loglik - e.loglik)).toBeLessThan(1e-6 * Math.abs(e.loglik) + 1e-7);
    // (UKgas trend ended with L-BFGS-B's code 52 before the fit was made on the normalised series in 1.32.0; now 0, as R)
    expect(f.code).toBe(0);
    // (the residuals follow the variances, where R's L-BFGS-B stops: 7.7e-6 observed; 1e-3 before)
    if (e.residuals?.v) f.residuals.slice(0, 20).forEach((v, i) => expect(Math.abs(v - e.residuals.v[i]), `resid ${i}`).toBeLessThan(1e-4));
    // (3.3e-5 observed since 1.52.0, at the same log-likelihood to 1e-7: they follow the variances, where the search stops)
    if (e.fitted?.v) f.fitted.level!.slice(0, 20).forEach((v, i) => expect(Math.abs(v - e.fitted.v[i]) / Math.abs(e.fitted.v[i])).toBeLessThan(1e-4));
  });
  it("missing values: R's variances; the Gaussian loglik (Decisions 11)", () => {
    const pat: Record<string, number[]> = { one_mid: [30], two_mid: [30, 31], three_spread: [20, 21, 50], five: [10, 20, 30, 40, 50], end: [100], last_two: [99, 100], many: Array.from({ length: 19 }, (_, i) => 5 * (i + 1)) };
    for (const [key, idx] of Object.entries(pat)) {
      const y = [...D.Nile] as number[];
      for (const i of idx) y[i - 1] = NaN;
      const f = structTS(y, { type: "level" }), e = S3[key];
      coefClose(Object.values(f.coef), e.coef, key);
      expect(Math.abs(f.loglik - e.cand_std), key).toBeLessThan(1e-5);
      expect(f.loglik).not.toBeCloseTo(e.loglik, 1);
    }
    expect(() => structTS([NaN, 1, 2, 3], { type: "level" })).toThrow("the first value of the time series must not be missing");
  });
  it("fixed, init, control, errors (Decisions 12, 13)", () => {
    const f2 = structTS(D.Nile, { type: "level", fixed: [1500, NaN] });
    coefClose(Object.values(f2.coef), S4.fixed_nile_level_2.coef, "fixed");
    const fd = structTS(lg(D.UKgas), { type: "BSM", frequency: 4, fixed: [0.1, 0.001, NaN, NaN] });
    coefClose(Object.values(fd.coef), S4.fixed_docs_bsm.fit.coef, "docs");
    const m1 = structTS(D.Nile, { type: "level", optimControl: { maxit: 1 } });
    expect(m1.code).toBe(1);
    expect(m1.warnings[0]).toContain("possible convergence problem: 'optim' gave code = 1");
    expect(() => structTS(D.Nile, { type: "level", fixed: [1500] })).toThrow("'fixed' must have 2 values (level, epsilon)");
    expect(() => structTS(D.Nile, { type: "level", fixed: [1500, 15000] })).toThrow("all parameters were fixed");
    expect(() => structTS(D.Nile, { type: "level", init: [1, 2, 3] })).toThrow("'init' must have 2 values");
    expect(() => structTS(D.Nile, { type: "level", init: [0, 0] })).toThrow("starting values must be positive and finite");
    expect(() => structTS(new Array<number>(20).fill(3), { type: "level" })).toThrow("the series is constant");
    expect(() => structTS(D.lh, { type: "BSM" })).toThrow("frequency must be a positive integer >= 2 for BSM");
    expect(structTS(D.lh).type).toBe("trend");
    expect(structTS(lg(D.UKgas), { frequency: 4 }).type).toBe("BSM");
  });
});

describe("tsSmooth and tsdiag", () => {
  it("the smoothed states (R's KalmanSmooth of model0; tsSmooth with nit -1)", () => {
    const f = structTS(D.Nile, { type: "level" });
    // R's experiment smoothed model0 with nit 0 (the first state then known exactly: 1120 with variance 0)
    const k = kalmanSmooth(D.Nile, f.model0, { nit: 0 });
    k.smooth.slice(0, 3).forEach((v, i) => expect(Math.abs(v[0]! - K5.ks_level.smooth_head[i]) / K5.ks_level.smooth_head[i]).toBeLessThan(1e-6));
    // (the smoothing uses each side's own fit: the variances, and so the smoothed variances, differ where R's
    // L-BFGS-B stops)
    k.var.slice(0, 3).forEach((v, i) => expect(Math.abs(v[0]![0]! - K5.ks_level.var_head[i])).toBeLessThan(1e-3 * Math.max(1, K5.ks_level.var_head[i])));
    const s = tsSmooth(f);
    expect(s.level!.length).toBe(100);
    expect(Math.abs(s.level![99]! - k.smooth[99]![0]!)).toBeLessThan(1e-6);
  });
  it("the Ljung-Box p-values with fitdf 0", () => {
    const f = structTS(lg(D.UKgas), { type: "BSM", frequency: 4 });
    const d = tsdiag(f);
    d.pValues.forEach((v, i) => expect(Math.abs(v - TD.structts_lb.p_fitdf0[i])).toBeLessThan(1e-4));
    expect(tsdiag(f, { gofLag: 5 }).pValues.length).toBe(5);
    const l = tsdiag(structTS(D.Nile, { type: "level" }));
    l.pValues.forEach((v, i) => expect(Math.abs(v - TD.level_lb.p[i])).toBeLessThan(1e-4));
    const fa = arima(D.lh, { order: [1, 0, 0] });
    // rStats.js's arima of lh agrees with R's to about 1e-5
    tsdiag(fa).pValues.forEach((v, i) => expect(Math.abs(v - TD.arima_lb.p_fitdf0[i])).toBeLessThan(1e-4));
    expect(d.acfBand).toBeCloseTo(1.959963984540054 / Math.sqrt(108), 14);
  });
});
