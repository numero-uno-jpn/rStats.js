// ets: the starting values of the smoothing parameters reach the higher of two tops of the likelihood, and a fixed
// value close to its limit leaves a start (claude-code-work's Issue 34; experiments/ets-starts/log.ja.md).
import { describe, expect, it } from "vitest";
import { admissible, ets, forecastEts } from "../src/timeseries/ets.js";
import { stable } from "../src/timeseries/etsProfile.js";

const cyclic = [86.1, 93.653, 96.121, 95.582, 94.04, 91.048, 85.272, 77.219, 70.143, 68.548, 74.59, 85.112,
  93.659, 96.391, 95.077, 94.132, 95.776, 97.897, 96.032, 88.221, 78.233, 72.768, 75.307, 83.698,
  93.115, 100.03, 103.979, 106.553, 108.304, 106.9, 99.665, 87.822, 76.961, 73.341, 79.631, 92.722];

describe("ets: the starts of the search", () => {
  it.each([["AAN", -117.3483], ["MAN", -121.908]])("%s of a cyclic series reaches the top at a large beta", (model, loglik) => {
    const free = ets(cyclic, { model, damped: false });
    expect(free.loglik).toBeCloseTo(loglik, 3);
    // no fixed beta does better than the free one
    for (const beta of [1e-4, 0.1, 0.5, 0.9, 0.95, 0.9999]) expect(ets(cyclic, { model, damped: false, beta }).loglik).toBeLessThanOrEqual(free.loglik + 1e-6);
  });

  it("chooses the model with the trend, as R", () => {
    // R 4.5.2, forecast 9.0.2: ETS(A,A,N), AICc 247.43
    const f = ets(cyclic, { model: "ZZN", damped: false });
    expect(f.method).toBe("ETS(A,A,N)");
    expect(f.aicc).toBeLessThan(247.43);
  });

  it("fits with beta, gamma or alpha fixed close to the limit", () => {
    // R: -118.70 with beta 0.95, -117.68 with 0.99
    expect(ets(cyclic, { model: "AAN", damped: false, beta: 0.95 }).loglik).toBeGreaterThan(-118.7);
    expect(ets(cyclic, { model: "AAN", damped: false, beta: 0.99 }).loglik).toBeGreaterThan(-117.68);
    const g = ets(cyclic, { model: "ANA", frequency: 12, gamma: 0.95 });
    expect(g.par.gamma).toBe(0.95);
    expect(g.par.alpha).toBeLessThanOrEqual(0.05 + 1e-12);
    const a = ets(cyclic, { model: "AAA", damped: false, frequency: 12, alpha: 0.97 });
    expect(a.par.alpha).toBe(0.97);
    expect(a.par.gamma!).toBeLessThanOrEqual(0.03 + 1e-12);
  });

  it("the fit does not depend on the scale", () => {
    const f = ets(cyclic, { model: "AAN", damped: false }), g = ets(cyclic.map((v) => v * 1024), { model: "AAN", damped: false });
    expect(g.par.beta!).toBeCloseTo(f.par.beta!, 6);
    expect(g.loglik + cyclic.length * Math.log(1024)).toBeCloseTo(f.loglik, 6);
  });
});

describe("ets with multiplicative errors after an outlier", () => {
  // every start gave a mean below 0 somewhere, and the error was "no model able to be fitted"; R's forecast fits such series,
  // often with means below 0
  it("fits a series without a season", () => {
    const y = [0.7, 0.72, 0.94, 0.67, 0.81, 0.74, 0.81, 0.73, 0.8, 0.81, 0.89, 0.89, 0.84, 999.78, 0.75, 0.76, 0.84, 0.81, 0.75, 0.8, 0.83, 0.74,
      0.75, 0.83, 0.77, 0.72, 0.9, 0.91, 0.78, 0.76, 0.76, 0.82, 0.73, 0.87, 0.66, 0.72, 0.81, 0.69, 0.79, 0.74];
    const fit = ets(y, { model: "MAN", damped: false });
    expect(Number.isFinite(fit.loglik)).toBe(true);
    expect(Math.min(...fit.fitted)).toBeGreaterThan(0);
  });
  it("fits a seasonal series", () => {
    const season = [0, 40, 60, 64, 70, 30, 20, 5, 0, -25, -5, 20], y = Array.from({ length: 48 }, (_, i) => 100 + season[i % 12]! + ((i * 7) % 11));
    y[12] = 8500;
    const fit = ets(y, { frequency: 12, model: "MAA", damped: true });
    expect(Number.isFinite(fit.loglik)).toBe(true);
    expect(Math.min(...fit.fitted)).toBeGreaterThan(0);
  });
  // forecast 9.1.0 (R 4.6.2) of the first series: -131.147; the search from the mean of the first values ended at -120.352,
  // -144.698 and -135.471 (experiments/ets-outlier/log.ja.md)
  it("reaches the higher top", () => {
    const series: [number[], number][] = [
      [[104.26, 101.2, 105.49, 105.05, 10555, 114.7, 110.71, 110, 109.65, 107.75, 118.73, 116.31, 120.96, 120.14], -100.262],
      [[98.61, 101.31, 103.61, 99.13, 10401, 107.29, 105.98, 108.9, 104.75, 116.18, 115.2, 118.86, 118.36, 118.64, 121.15, 123.56, 120.73, 124.63], -122.65],
      [[102.47, 101.72, 106.24, 101.52, 100.64, 98.9, 96.01, 98.16, 93.82, 930.6, 99.99, 99.61, 100.8, 97.56, 90.78, 95.14, 96.84, 90.69, 92.12, 97.16], -131.594],
    ];
    for (const [y, loglik] of series) {
      const fit = ets(y, { model: "MAN", damped: false });
      expect(fit.loglik).toBeGreaterThan(loglik - 0.01);
      expect(Math.min(...fit.fitted)).toBeGreaterThan(0);
      // the model without the trend is a special case of it
      expect(fit.loglik).toBeGreaterThan(ets(y, { model: "MNN" }).loglik - 0.1);
    }
  });
  // ordinary quarterly data; forecast 9.1.0 (R 4.6.2): -48.269; the search over all parameters stopped at -48.279
  it("optimises the states once more with the smoothing parameters at their bounds", () => {
    const y = [17.7, 26.4, 20.5, 32.2, 17, 23.6, 19.1, 31.9, 19.6, 26.8, 22.8, 34, 20.2, 26.7, 20.4, 31.3, 20.2, 26.8, 21.9, 31.9, 18.6, 27.5, 22.5, 35, 19.7, 26.5, 21.5, 33.4];
    expect(ets(y, { frequency: 4, model: "MAA", damped: false }).loglik).toBeGreaterThan(-48.2535);
  });
  // forecast 9.1.0: -49.886; the search ended at -51.501 with gamma 0.62
  it("reaches a top with all smoothing parameters near their lower bounds", () => {
    const fit = ets([3, 2, 5, 5, 3, 4, 5, 5, 2, 1, 5, 6, 2, 2, 3, 2, 7, 3, 2, 4, 7, 3, 1, 7], { frequency: 4, model: "ANA" });
    expect(fit.loglik).toBeGreaterThan(-49.879);
    expect(fit.par.gamma).toBeLessThan(0.001);
  });
});

// The states solved for and the smoothing parameters alone searched (src/timeseries/etsProfile.ts,
// experiments/ets-profile/log.ja.md)
describe("ets with the initial states solved for", () => {
  // the differential run's ets#400005385; forecast 9.1.0 (R 4.6.2): -367.521; the search over all parameters stopped at
  // -378.028, alpha 1e-4, before a valley near alpha 0.3
  it("crosses the valley between a small and a large alpha", () => {
    const y = [3,5,3,4,4,4,5,2,2,4,4,4,4,5,2,2,1,2,5,3,4,5,5,5,4,5,1,1,1,3,5,5,5,5,5,3,1,3,1,1,3,5,5,5,5,5,4,2,1,4,1,4,5,5,5,4,3,3,3,2,2,5,3,4,4,4,5,2,2,4,4,4,4,5,3,3,2,2,5,3,5,5,5,5,3,5,1,1,1,3,5,5,5,5,5,3,3,5,1,1,2,3,5,5,5,5,5,3,1,3,1,1,3,5,5,5,5,5,4,2,1,4,1,4,5,5,5,4,4,4,2,2,2,5,3,5,4,4,3,2,4,4];
    const fit = ets(y, { frequency: 12, model: "MAA", damped: false });
    expect(fit.loglik).toBeGreaterThan(-365.716);
    expect(Math.min(...fit.fitted)).toBeGreaterThan(0);
  });
  // ets#400010724: "no model able to be fitted" before
  // two series of the fuzzing (2026-12-29) where 1.52.0 stopped at a lower top than 1.51.1: -138.3656 and -228.2065
  it("stays at a good top of the grid when it is refined", () => {
    const y = [3, 1, 1, 1, 1, 1, 2, 1, 2, 3, 5, 5, 4, 2, 3, 2, 3, 4, 4, 5, 5, 5, 5, 5, 3, 5, 5, 5, 5, 5, 5, 5, 50, 5, 5, 5].map((v) => 100000 + v);
    const fit = ets(y, { model: "ANN" });
    expect(fit.loglik).toBeCloseTo(-138.34378, 4);
    expect(fit.par.alpha).toBeCloseTo(0.10246, 3);
  });

  it("finds a top narrower than the grid", () => {
    const y = [7, 30, 17, 10, 24, 33, 17, 21, 16, 15, 5, 24, 8, 29, 12, 8, 24, 35, 18, 17, 18, 17, 4, 22, 4, 27, 9, 9, 23, 32, 14, 16, 18, 16, 7, 18, 6, 26, 12, 11, 21, 35, 16, 21, 18, 14, 8, 23, 12, 30, 15, 10, 23, 35, 18, 20, 18, 19, 3, 21, 9, 33, 13, 13, 25, 36, 18, 18, 18, 17, 5, 19, 6, 28, 10, 9, 19, 32, 13, 14, 14, 14, 3, 21, 7, 24, 10, 6, 20, 34, 14, 18, 14, 14, 1, 16, 5, 27, 11, 11, 20, 32, 14, 18, 16, 17, 4, 19, 7, 28, 11, 7, 22, 30, 14, 13, 15, 17, 6, 18, 9, 30, 12, 11, 24, 37, 15, 17, 19, 19, 3, 24, 13, 34, 16, 14, 26, 38, 23, 24, 18, 18, 7, 21, 11, 31, 16, 12, 24, 36, 15, 22, 20, 18, 7, 24, 12, 32, 15, 11, 26, 35, 16, 21, 19, 19, 5, 20, 9, 26, 10, 7, 20, 37, 12, 17, 16, 16, 4, 18, 9, 28, 12, 6].map((v) => v / 10);
    const fit = ets(y, { frequency: 12, model: "MAA", damped: false });
    expect(fit.loglik).toBeCloseTo(-227.7938, 3); // forecast::ets: -227.8533
    expect(fit.par.gamma).toBeCloseTo(0.0895, 2);
  });

  it("fits a series that the model gives exactly", () => {
    const y = Array.from({ length: 24 }, (_, i) => [1, 2, 1, 3][i % 4]!);
    for (const model of ["AAA", "ANA", "MAA"]) {
      const fit = ets(y, { frequency: 4, model });
      fit.fitted.forEach((v, i) => expect(v).toBeCloseTo(y[i]!, 12));
      forecastEts(fit, { h: 4 }).mean.forEach((v, i) => expect(v).toBeCloseTo(y[i]!, 10));
    }
  });
  it("does not depend on the scale, nor additive models on a common value", () => {
    const y = [17.7, 26.4, 20.5, 32.2, 17, 23.6, 19.1, 31.9, 19.6, 26.8, 22.8, 34, 20.2, 26.7, 20.4, 31.3, 20.2, 26.8, 21.9, 31.9, 18.6, 27.5, 22.5, 35];
    for (const model of ["AAA", "MAA", "MNA"]) {
      const a = ets(y, { frequency: 4, model, damped: false }), b = ets(y.map((v) => v * 1024), { frequency: 4, model, damped: false });
      expect(b.par.alpha).toBe(a.par.alpha);
      expect(b.par.l).toBeCloseTo(a.par.l * 1024, 6);
    }
    const a = ets(y, { frequency: 4, model: "ANA" }), b = ets(y.map((v) => v + 1000), { frequency: 4, model: "ANA" });
    expect(b.loglik).toBeCloseTo(a.loglik, 7);
  });
  it("keeps fixed smoothing parameters, one or all of them", () => {
    const y = [17.7, 26.4, 20.5, 32.2, 17, 23.6, 19.1, 31.9, 19.6, 26.8, 22.8, 34, 20.2, 26.7, 20.4, 31.3, 20.2, 26.8, 21.9, 31.9, 18.6, 27.5, 22.5, 35];
    const free = ets(y, { frequency: 4, model: "AAA", damped: false });
    for (const o of [{ alpha: 0.3 }, { beta: 0.2 }, { gamma: 0.4 }, { alpha: 0.3, beta: 0.1, gamma: 0.1 }]) {
      const fit = ets(y, { frequency: 4, model: "AAA", damped: false, ...o });
      expect(fit.par).toMatchObject(o);
      expect(fit.loglik).toBeLessThanOrEqual(free.loglik + 1e-9);
      expect(fit.nParams).toBe(free.nParams - Object.keys(o).length);
    }
  });
  it("has the stability condition of the discount matrix", () => {
    const p = new Float64Array(30), q = new Float64Array(30); let s = 11; const u = (): number => (s = (s * 48271) % 2147483647) / 2147483647;
    for (let i = 0; i < 3000; i++) {
      const m = [1, 4, 7, 12, 24][i % 5]!, trend = u() < 0.7, al = u(), be = trend ? u() * al : 0, ga = m > 1 ? u() * (1 - al) : 0, ph = trend && u() < 0.5 ? 0.8 + 0.18 * u() : 1;
      const spec = { error: "A", trend: trend ? "A" : "N", damped: ph < 1, season: m > 1 ? "A" : "N", m } as const;
      expect(stable(m, trend, al, be, ga, ph, p, q)).toBe(admissible(spec, al, be, ga, ph));
    }
  });
});
