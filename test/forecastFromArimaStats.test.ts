import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { arima, forecast, forecastFromArima } from "../src/entries/timeseries.js";

const y = [112, 118, 132, 129, 121, 135, 148, 148, 136, 119, 104, 118, 115, 126, 141, 135, 125, 149, 170, 170, 158, 133, 114, 140];

// This tolerance covers ARIMA maximum-likelihood fit differences, not forecast arithmetic: the stats reference
// coefficients are rounded, and forecastFromArima shares the already-checked forecast ARIMA prediction path.
const fitTolerance = 3e-5 * Math.max(...y.map(Math.abs));

function expectClose(actual: readonly number[], expected: readonly number[], tolerance: number): void {
  expect(actual).toHaveLength(expected.length);
  for (let i = 0; i < expected.length; i++) expect(Math.abs(actual[i]! - expected[i]!)).toBeLessThanOrEqual(tolerance);
}

function expectMatrixClose(actual: readonly (readonly number[])[], expected: readonly (readonly number[])[], tolerance: number): void {
  expect(actual).toHaveLength(expected.length);
  for (let i = 0; i < expected.length; i++) expectClose(actual[i]!, expected[i]!, tolerance);
}

describe("forecastFromArima with stats arima fits", () => {
  it("matches the stats arima reference within the fit tolerance", () => {
    const fit = arima(y, { order: [1, 0, 0] });
    const direct = forecastFromArima(fit, { h: 3, level: [95] });
    const dispatched = forecast(fit, { h: 3, level: [95] });

    expectClose(direct.mean, [137.22370426036332, 135.43979227171357, 134.29353759220859], fitTolerance);
    expectMatrixClose(direct.lower, [[111.5298957184400], [104.8990289363866], [101.9628515198314]], fitTolerance);
    expectMatrixClose(direct.upper, [[162.91751280228664], [165.98055560704054], [166.62422366458577]], fitTolerance);
    expect(direct.mean).toEqual(dispatched.mean);
    expect(direct.lower).toEqual(dispatched.lower);
    expect(direct.upper).toEqual(dispatched.upper);
    expect(direct.level).toEqual(dispatched.level);
    expect(direct.method).toBe(dispatched.method);
    expect(direct.warnings).toEqual(fit.warnings);
  });

  it("matches the differenced ARIMA(2,1,1) means and 80/95 percent intervals", () => {
    const fit = arima(y, { order: [2, 1, 1] });
    const result = forecastFromArima(fit, { h: 3, level: [80, 95] });

    expectClose(result.mean, [160.88133459332417, 163.77689521492243, 153.84284239848799], fitTolerance);
    expectMatrixClose(result.lower, [[145.7294, 137.7084], [140.1326, 127.6161], [127.4459, 113.4721]], fitTolerance);
    expectMatrixClose(result.upper, [[176.0333, 184.0543], [187.4212, 199.9377], [180.2398, 194.2135]], fitTolerance);
  });

  // RC4-1 of 1.47.0's review (1.48.0 A1): the tolerance above is that of the fits; here the fit is fixed at R's
  // 17-digit estimates (oracle/forecastFromArimaStats.R: forecast 9.1.0's forecast() of the stats::arima fits, and of
  // the fits whose coefficients are fixed there), so that sigma2 and the forecast arithmetic are compared tightly
  it("matches forecast() of R's fits to 1e-12 at R's 17-digit coefficients", () => {
    const fx = JSON.parse(readFileSync(new URL("./fixtures/forecastFromArimaStats.json", import.meta.url), "utf8"));
    for (const k of ["ar1", "arima211"] as const) {
      const e = fx[k];
      const level: number[] = [e.level].flat();
      const fit = arima(fx.y, { order: e.order, fixed: e.coef.map(Number), transformPars: false });
      expect(Math.abs(fit.sigma2 - Number(e.sigma2)), `${k} sigma2`).toBeLessThanOrEqual(1e-12 * Number(e.sigma2));
      // R's fixed fit gives the same forecasts as its estimated one
      expect(e.fixed.mean, k).toEqual(e.mean);
      const f = forecastFromArima(fit, { h: 3, level });
      const lower = level.flatMap((_, j) => f.lower.map((row) => row[j]!));
      const upper = level.flatMap((_, j) => f.upper.map((row) => row[j]!));
      for (const [got, want, what] of [[f.mean, e.mean, "mean"], [lower, e.lower, "lower"], [upper, e.upper, "upper"]] as const) {
        expect(got, `${k} ${what}`).toHaveLength(want.length);
        got.forEach((v, i) => expect(Math.abs(v - Number(want[i])), `${k} ${what}[${i}]`).toBeLessThanOrEqual(1e-12 * Math.abs(Number(want[i]))));
      }
    }
  });

  it("supports a one-step forecast and one requested confidence level", () => {
    const fit = arima(y, { order: [1, 0, 0] });
    const result = forecastFromArima(fit, { h: 1, level: [95] });
    expect(result.mean).toHaveLength(1);
    expect(result.lower[0]).toHaveLength(1);
    expect(result.upper[0]).toHaveLength(1);
    expect(Number.isFinite(result.mean[0]!)).toBe(true);
  });

  it("requires future regressors with the fitted column count, horizon, and finite values", () => {
    const xreg = [y.map((_, i) => i + 1)];
    const fit = arima(y, { order: [1, 0, 0], xreg, xregNames: ["trend"] });
    expect(() => forecastFromArima(fit, { h: 3 })).toThrow(RangeError);
    expect(() => forecastFromArima(fit, { h: 3, xreg: [[1, 2]] })).toThrow(RangeError);
    expect(() => forecastFromArima(fit, { h: 3, xreg: [[1, 2, 3], [4, 5, 6]] })).toThrow(RangeError);
    expect(() => forecastFromArima(fit, { h: 3, xreg: [[1, Number.NaN, 3]] })).toThrow(RangeError);
    const result = forecastFromArima(fit, { h: 3, xreg: [[25, 26, 27]] });
    expect(result.mean).toHaveLength(3);
    expect(result.mean.every(Number.isFinite)).toBe(true);
  });

  it("preserves fit warnings and rejects malformed state-space dimensions", () => {
    const fit = arima(y, { order: [1, 0, 0], fixed: [0.5, Number.NaN] });
    expect(fit.warnings.length).toBeGreaterThan(0);
    expect(forecastFromArima(fit, { h: 2 }).warnings).toEqual(fit.warnings);

    const ordinary = arima(y, { order: [1, 0, 0] });
    const malformed = { ...ordinary, model: { ...ordinary.model, P: [] } };
    expect(() => forecastFromArima(malformed, { h: 2 })).toThrow(TypeError);
    const malformedState = { ...ordinary, model: { ...ordinary.model, a: [] } };
    expect(() => forecastFromArima(malformedState, { h: 2 })).toThrow(TypeError);
  });

  it("does not mutate the fitted stats result", () => {
    const fit = arima(y, { order: [1, 0, 0] });
    const before = { x: fit.x.slice(), xreg: fit.xreg.map((column) => column.slice()), warnings: fit.warnings.slice(), sigma2: fit.sigma2 };
    forecastFromArima(fit, { h: 2 });
    expect(fit.x).toEqual(before.x);
    expect(fit.xreg).toEqual(before.xreg);
    expect(fit.warnings).toEqual(before.warnings);
    expect(fit.sigma2).toBe(before.sigma2);
  });

  it("keeps forecasts finite for a very large but representable series scale", () => {
    const fit = arima(y.map((value) => value * 1e150), { order: [1, 0, 0] });
    const result = forecastFromArima(fit, { h: 2, level: [95] });
    expect(result.mean.every(Number.isFinite)).toBe(true);
    expect(result.lower.flat().every(Number.isFinite)).toBe(true);
    expect(result.upper.flat().every(Number.isFinite)).toBe(true);
  });
});
